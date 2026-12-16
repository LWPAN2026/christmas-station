(() => {
  'use strict';
  const day = document.getElementById('cal-day');
  const month = document.getElementById('cal-month');
  const paper = document.getElementById('cal-paper');
  const old = document.getElementById('cal-old');
  const arm = document.getElementById('cal-arm');
  if (![day,month,paper,old,arm].every(Boolean)) return;
  const target = Date.UTC(2026,11,24);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  let current = Math.min(Date.UTC(+parts.year,+parts.month-1,+parts.day),target);
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const show = t => {const d=new Date(t);day.textContent=d.getUTCDate();month.textContent=months[d.getUTCMonth()];};
  const finish = () => {show(target);paper.setAttribute('opacity','0');};
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !paper.animate) {finish();return;}
  // Bound the animation for visitors well before the event: ordinary December dates flip daily.
  const days = Math.round((target-current)/86400000);
  const step = days > 31 ? Math.ceil(days/24) : 1;
  const duration = Math.min(600,Math.max(120,4200/Math.max(1,Math.ceil(days/step))));
  const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
  async function play(){
    show(current); await wait(350);
    while(current<target){
      old.textContent=new Date(current).getUTCDate();
      current=Math.min(current+step*86400000,target);show(current);paper.setAttribute('opacity','1');
      const a=paper.animate([{transform:'scaleY(1)',opacity:1},{transform:'scaleY(.12)',opacity:.9,offset:.65},{transform:'scaleY(-.2)',opacity:0}],{duration,easing:'ease-in-out',fill:'forwards'});
      const b=arm.animate([{transform:'rotate(0deg)'},{transform:'rotate(-28deg)',offset:.4},{transform:'rotate(0deg)'}],{duration,easing:'ease-in-out'});
      await a.finished;paper.setAttribute('opacity','0');a.cancel();b.cancel();
    }finish();
  }
  play().catch(finish);
})();
