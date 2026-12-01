const menuToggle=document.getElementById("menuToggle"),mainNav=document.getElementById("mainNav");
if(menuToggle)menuToggle.addEventListener("click",()=>mainNav.classList.toggle("open"));
const demoReviews=[
 {stars:"★★★★★",text:"“Me sentí escuchada y acompañada desde el primer momento. La atención fue muy cálida.”",name:"Paciente Dermis",date:"Opinión de ejemplo"},
 {stars:"★★★★★",text:"“Un espacio muy cuidado, profesional y agradable. Recomiendo la experiencia.”",name:"Paciente Dermis",date:"Opinión de ejemplo"},
 {stars:"★★★★★",text:"“Me gustó mucho la atención personalizada y la claridad al explicar cada paso.”",name:"Paciente Dermis",date:"Opinión de ejemplo"}
];
let reviewIndex=0;
function renderReview(){const r=demoReviews[reviewIndex];["reviewStars","reviewText","reviewName","reviewDate"].forEach((id,i)=>document.getElementById(id).textContent=[r.stars,r.text,r.name,r.date][i]);}
["prevReview","nextReview"].forEach((id,i)=>{const b=document.getElementById(id);if(b)b.addEventListener("click",()=>{reviewIndex=(reviewIndex+(i?1:demoReviews.length-1))%demoReviews.length;renderReview()})});
setInterval(()=>{if(document.getElementById("reviewText")){reviewIndex=(reviewIndex+1)%demoReviews.length;renderReview()}},6000);
