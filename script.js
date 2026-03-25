
let device=null, characteristic=null;
let connected=false, tracking=false, trackingTimer=null;
let lastLat=null,lastLon=null,lastAltBaro=null,lastVario=null,lastSpeed=null,lastCourse=0;
let live24Enabled=false, puretrackEnabled=false;
let flightStart=null;

document.getElementById('live24switch').onchange=e=>live24Enabled=e.target.checked;
document.getElementById('puretrackswitch').onchange=e=>puretrackEnabled=e.target.checked;

async function connectVario(){
  try{
    document.getElementById('led').className='led orange';
    document.getElementById('status-text').textContent='Connexion...';
    device=await navigator.bluetooth.requestDevice({filters:[{services:['ffe0']}]});
    device.addEventListener('gattserverdisconnected',handleDisconnect);
    const server=await device.gatt.connect();
    const service=await server.getPrimaryService('ffe0');
    characteristic=await service.getCharacteristic('ffe1');
    await characteristic.startNotifications();
    characteristic.addEventListener('characteristicvaluechanged',handleData);
    connected=true;
    document.getElementById('led').className='led green';
    document.getElementById('status-text').textContent='Connecté';
  }catch(e){
    document.getElementById('led').className='led red';
    document.getElementById('status-text').textContent='Erreur';
  }
}

function handleDisconnect(){connected=false;document.getElementById('led').className='led red';document.getElementById('status-text').textContent='Déconnecté';stopTracking();}

function handleData(e){
  const line=new TextDecoder().decode(e.target.value).trim();
  if(!line)return;

  if(line.startsWith('$LXWP0')){
    const p=line.split(',');
    lastAltBaro=parseFloat(p[3]);
    lastVario=parseFloat(p[4]);
    document.getElementById('alt-baro').textContent=lastAltBaro.toFixed(1);
    document.getElementById('vario').textContent=lastVario.toFixed(2);
  }

  if(line.startsWith('$GPRMC')){
    const p=line.split(',');
    lastLat=dmToDecimal(p[3],p[4]);
    lastLon=dmToDecimal(p[5],p[6]);
    lastSpeed=parseFloat(p[7])*1.852;
    lastCourse=parseFloat(p[8]);
    document.getElementById('speed').textContent=lastSpeed.toFixed(1);
    updateHeadingArrow(lastCourse);
    updateWindArrow(lastCourse); // placeholder wind
  }
}

function dmToDecimal(raw,hemi){let v=parseFloat(raw);let deg=Math.floor(v/100);let min=v-deg*100;let dec=deg+min/60;return (hemi=='S'||hemi=='W')?-dec:dec;}
function updateHeadingArrow(c){document.getElementById('heading-arrow').style.transform=`rotate(${c}deg)`;}
function updateWindArrow(c){document.getElementById('wind-arrow').style.transform=`rotate(${(c+180)%360}deg)`;} // placeholder

function toggleTracking(){if(!tracking){startTracking();}else{stopTracking();}}

function startTracking(){if(!connected){connectVario();return;}if(!live24Enabled&&!puretrackEnabled){alert('Activer un service');return;}tracking=true;flightStart=Date.now();document.getElementById('startBtn').textContent='STOP';trackingTimer=setInterval(sendTracking,2000);}

function stopTracking(){tracking=false;document.getElementById('startBtn').textContent='START';clearInterval(trackingTimer);}

function sendTracking(){if(!lastLat||!lastLon||!lastAltBaro)return;if(live24Enabled)sendLiveTrack24();if(puretrackEnabled)sendPureTrack();}
async function sendLiveTrack24(){/* placeholder */}
async function sendPureTrack(){/* placeholder */}

setInterval(()=>{
  document.getElementById('clock').textContent=new Date().toLocaleTimeString();
  if(flightStart){let diff=Math.floor((Date.now()-flightStart)/1000);let m=String(Math.floor(diff/60)).padStart(2,'0');let s=String(diff%60).padStart(2,'0');document.getElementById('flight-time').textContent=`${m}:${s}`;}
},1000);
