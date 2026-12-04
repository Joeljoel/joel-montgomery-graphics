document.documentElement.classList.add('utilities-has-js');
const sidebar=document.querySelector('.utilities-sidebar');
const toggle=sidebar.querySelector('.utilities-toggle');
toggle.addEventListener('click',()=>{
  const open=sidebar.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded',String(open));
});
