export const pages = {
  '/': 'Custom cakes, weekly desserts & baking classes',
  '/studio': 'Custom cakes, weddings & dessert tables',
  '/desserts': 'Dessert Shower menu & pre-orders',
  '/classes': 'Cake decorating classes',
  '/story': 'Shahma Nazar | Awards & qualifications',
  '/contact': 'Contact & directions',
  '/admin': 'Studio dashboard'
}

export const initial = [
  ['cake','Gold roses','white-cake-with-gold-roses','Wedding'],
  ['cake','Lilac & ivory','purple-draped-tiered-cake','Wedding'],
  ['cake','Red rosettes','red-rose-cake','Celebration'],
  ['cake','Pink garden','pink-floral-tiered-cake','Celebration'],
  ['cake','Animal friends','animal-theme-cake','Celebration'],
  ['cake','Blue dessert table','blue-dessert-table','Dessert table'],
  ['dessert','French Apple Pie in a Can','french-apple-pie-in-a-can'],
  ['dessert','Lebanese Golden Mahalabia','lebanese-golden-mahalabia-in-can'],
  ['dessert','Finnish Lemon Blueberry Cloud','finnish-lemon-blueberry-cloud-in-can'],
  ['dessert','Filipino Mango Float','filipino-mango-float-in-can'],
  ['class','Two-tier wedding cake workshop','cake-decorating','Learn to support, stack and finish two cake tiers.'],
].map(([type,name,image,detail=''])=>({type,name,image:'/menu/'+image+'.jpg',detail,price:'',status:type==='cake'?'Published':'Enquiry',featured:false}))

export const whatsapp = message => 'https://wa.me/94767707765?text='+encodeURIComponent(message)
