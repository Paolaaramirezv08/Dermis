const calendar=document.getElementById("calendar"),monthLabel=document.getElementById("monthLabel"),selectedDateEl=document.getElementById("selectedDate"),slotsEl=document.getElementById("slots"),notice=document.getElementById("bookingNotice");
const names=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const hours=Array.from({length:9},(_,i)=>`${String(i+8).padStart(2,"0")}:00`);
const DRAFT="dermis_pending_booking";
let view=new Date();view.setDate(1);let selected=null,selectedSlot=null;
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const bookings=()=>JSON.parse(localStorage.getItem("dermis_demo_bookings")||"[]");
function draw(){
 calendar.querySelectorAll(".day,.empty").forEach(e=>e.remove());
 monthLabel.textContent=names[view.getMonth()]+" "+view.getFullYear();
 const offset=(view.getDay()+6)%7,days=new Date(view.getFullYear(),view.getMonth()+1,0).getDate(),today=new Date();today.setHours(0,0,0,0);
 for(let i=0;i<offset;i++){const x=document.createElement("span");x.className="day empty";calendar.append(x)}
 for(let n=1;n<=days;n++){const d=new Date(view.getFullYear(),view.getMonth(),n),k=key(d),b=bookings().filter(x=>x.date===k&&x.status!=="Cancelado"),past=d<today,full=b.length>=hours.length,btn=document.createElement("button");btn.className="day"+(past?" past":full?" full":"")+(selected===k?" selected":"");btn.textContent=n;btn.disabled=past||full;btn.title=full?"Sin turnos disponibles":past?"Fecha no disponible":"Turnos disponibles";if(!past&&!full)btn.style.background="#f4e8c5";btn.addEventListener("click",()=>{selected=k;selectedSlot=null;notice.textContent="";draw();drawSlots()});calendar.append(btn)}
}
function drawSlots(){
 if(!selected){selectedDateEl.textContent="Seleccioná un día";return}
 const [y,m,d]=selected.split("-").map(Number);selectedDateEl.textContent=`${d} de ${names[m-1]} de ${y}`;
 const taken=bookings().filter(x=>x.date===selected&&x.status!=="Cancelado").map(x=>x.time);slotsEl.innerHTML="";
 hours.forEach(h=>{const b=document.createElement("button");b.className="slot";b.textContent=h;b.disabled=taken.includes(h);if(selectedSlot===h)b.classList.add("selected");b.addEventListener("click",()=>{selectedSlot=h;drawSlots();confirmBooking()});slotsEl.append(b)});
}
function confirmBooking(){
 const user=JSON.parse(localStorage.getItem("dermis_demo_session")||"null");
 if(!user){
  localStorage.setItem(DRAFT,JSON.stringify({date:selected,time:selectedSlot}));
  notice.innerHTML='Para reservar, necesitás una cuenta. <div class="booking-actions"><a class="button button-primary" href="registro.html">Registrarme para continuar</a><a class="button button-outline" href="login.html">Ya tengo cuenta</a></div>';
  return;
 }
 const already=bookings().some(x=>x.date===selected&&x.time===selectedSlot&&x.status!=="Cancelado");
 if(already){notice.textContent="Ese horario acaba de ocuparse. Elegí otro.";selectedSlot=null;draw();drawSlots();return}
 notice.innerHTML=`<div class="booking-confirm"><strong>¿Confirmás tu turno?</strong><p>${selected} · ${selectedSlot}</p><button class="button button-primary" id="confirmFinal">Confirmar turno</button></div>`;
 document.getElementById("confirmFinal").addEventListener("click",()=>{
  const all=bookings();
  if(all.some(x=>x.date===selected&&x.time===selectedSlot&&x.status!=="Cancelado")){notice.textContent="Ese horario acaba de ocuparse. Elegí otro.";selectedSlot=null;draw();drawSlots();return}
  all.push({id:Date.now(),date:selected,time:selectedSlot,email:user.email,name:[user.firstName,user.lastName].filter(Boolean).join(" "),status:"Reservado",createdAt:new Date().toISOString()});
  localStorage.setItem("dermis_demo_bookings",JSON.stringify(all));localStorage.removeItem(DRAFT);
  notice.innerHTML='<div class="booking-confirm"><strong>¡Tu turno quedó reservado!</strong><p>Guardamos tu reserva correctamente.</p><a class="button button-primary" href="index.html">Listo</a></div>';
  selectedSlot=null;draw();drawSlots();
 });
}
document.getElementById("prevMonth").addEventListener("click",()=>{view.setMonth(view.getMonth()-1);draw()});
document.getElementById("nextMonth").addEventListener("click",()=>{view.setMonth(view.getMonth()+1);draw()});
const draft=JSON.parse(localStorage.getItem(DRAFT)||"null");
if(draft){selected=draft.date;selectedSlot=draft.time;const [yy,mm]=selected.split("-").map(Number);view=new Date(yy,mm-1,1)}
draw();drawSlots();
if(draft){const user=JSON.parse(localStorage.getItem("dermis_demo_session")||"null");if(user){notice.innerHTML=`Veo que estabas por reservar el ${draft.date} a las ${draft.time}. <button class="button button-primary" id="resumeBooking">Continuar reserva</button>`;document.getElementById("resumeBooking").onclick=confirmBooking}}
