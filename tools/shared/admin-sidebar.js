document.documentElement.classList.add('utilities-has-js');
const sidebar=document.querySelector('.utilities-sidebar');
const toggle=sidebar.querySelector('.utilities-toggle');
toggle.addEventListener('click',()=>{
  const open=sidebar.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded',String(open));
});

// Keep the selected dashboard icon visible on narrow screens.
const mobileNav=matchMedia('(max-width: 960px)');
function revealCurrentUtility(){
  if(!mobileNav.matches)return;
  const menu=sidebar.querySelector('.utilities-menu');
  const selected=menu.querySelector('[aria-current="page"]');
  if(!selected||!menu.clientWidth)return;
  const bounds=menu.getBoundingClientRect(),item=selected.getBoundingClientRect();
  if(item.left<bounds.left+4)menu.scrollLeft+=item.left-bounds.left-4;
  else if(item.right>bounds.right-4)menu.scrollLeft+=item.right-bounds.right+4;
}
mobileNav.addEventListener('change',revealCurrentUtility);
revealCurrentUtility();
