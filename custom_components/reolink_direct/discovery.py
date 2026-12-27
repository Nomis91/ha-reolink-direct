"""Local Baichuan discovery. No login or cloud lookup."""
import asyncio
import socket
from random import randint
from reolink_aio.baichuan.util import encrypt_udp_baichuan
from ipaddress import IPv4Address
from xml.etree.ElementTree import ParseError, fromstring

from reolink_aio.baichuan.udp_protocol import (
    MAGIC_UDP_CON, UDP_CONNECT_PORT,
    calc_crc, decrypt_udp_baichuan,
)
from reolink_aio.baichuan.xmls import UDP_GET_UID_XML


def parse_reply(data: bytes, transaction: int) -> str | None:
    if len(data) < 20 or data[:4] != bytes.fromhex(MAGIC_UDP_CON):
        return None
    if int.from_bytes(data[12:16], "little") != transaction:
        return None
    payload = data[20:]
    if len(payload) != int.from_bytes(data[4:8], "little") or calc_crc(payload) != data[16:20]:
        return None
    try:
        root = fromstring(decrypt_udp_baichuan(payload, transaction))
    except (ParseError, ValueError):
        return None
    for node in root.iter():
        if node.tag.lower() == "uid" and node.text:
            return node.text.strip().upper()
    return None


async def probe(target: str = "255.255.255.255") -> dict[str, str]:
    """Collect replies on the local broadcast domain."""
    loop = asyncio.get_running_loop()
    found = {}
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.setblocking(False)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        sock.bind(("0.0.0.0", 0))
        xml = UDP_GET_UID_XML.format(port=sock.getsockname()[1])
        transaction = randint(1000, 1000000)
        payload = encrypt_udp_baichuan(xml, transaction)
        request = (bytes.fromhex(MAGIC_UDP_CON) + len(payload).to_bytes(4, "little")
                   + (1).to_bytes(4, "little") + transaction.to_bytes(4, "little")
                   + calc_crc(payload) + payload)
        await loop.sock_sendto(sock, request, (target, UDP_CONNECT_PORT))
        try:
            async with asyncio.timeout(3):
                while True:
                    data, (host, _) = await loop.sock_recvfrom(sock, 16384)
                    uid = parse_reply(data, transaction)
                    if uid and IPv4Address(host).is_private:
                        found[uid] = host
        except TimeoutError:
            return found


async def discover(hass) -> dict[str, str]:
    """Resolve local device registry UIDs using router observations."""
    from homeassistant.helpers import device_registry as dr

    addresses = {}
    for state in hass.states.async_all("device_tracker"):
        mac = state.attributes.get("mac")
        ip = state.attributes.get("ip")
        if not mac or not ip:
            continue
        try:
            address = IPv4Address(ip)
        except ValueError:
            continue
        if address.is_private and not address.is_loopback:
            addresses[dr.format_mac(mac)] = str(address)

    devices = {}
    for device in dr.async_get(hass).devices.values():
        for kind, mac in device.connections:
            if kind != dr.CONNECTION_NETWORK_MAC or mac not in addresses:
                continue
            for domain, uid in device.identifiers:
                if domain in ("reolink", "reolink_direct"):
                    devices[uid.upper()] = addresses[mac]
    try:
        devices.update(await probe())
    except OSError:
        pass
    return devices
