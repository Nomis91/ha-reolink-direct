// Optional NextFloor plugin API v1. The dashboard component reads only HA state and floor geometry.
const plugin = {
  id: "reolink-direct",
  name: "Reolink Direct",
  version: "0.20.0",
  apiVersion: 1,
  roomSections: [{
    id: "plan-markers",
    render({hass, room}) {
      const entities=Object.keys(hass.states).filter(id=>{
        const a=hass.states[id].attributes;
        return id.startsWith("sensor.") && a.plan==="nextfloor" && a.room_id && a.room_id===room.id &&
          Array.isArray(a.markers) && "floor_position_reliable" in a;
      });
      if(!entities.length || !customElements.get("reolink-direct-plan"))return null;
      const card=document.createElement("reolink-direct-plan");
      card.setConfig({entities,title:room.name});
      card.hass=hass;
      return card;
    }
  }]
};
if(window.NextFloor)window.NextFloor.register(plugin);
else (window.__nextfloorPlugins??=[]).push(plugin);
