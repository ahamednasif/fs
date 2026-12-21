export const pages = {
  '/': 'Custom cakes, weekly desserts & baking classes',
  '/studio': 'Custom cakes, weddings & dessert tables',
  '/desserts': 'Dessert Shower menu & pre-orders',
  '/classes': 'Cake decorating classes',
  '/story': 'Shahma Nazar | Awards & qualifications',
  '/contact': 'Contact & directions',
  '/admin': 'Studio dashboard'
}

const milestones = [
  ['2024', 'NVQ Level 4 Cake Decorator', 'National Certificate, Sri Lanka'],
  ['2023', 'Sri Lanka Talent Awards', 'Talent Hub recognised Flour Shower in the Rising Stars – Women Entrepreneurs category.'],
  ['2021', 'Diploma in Confectionary Art with Merit', 'Nest Academy Sri Lanka and Dec-O-Cake'],
  ['2020', 'Level 3 Certificate in Sugarcraft', 'City & Guilds, through Nest Academy'],
  ['2020', 'Sri Lanka Cake Awards', 'Shahma received a plaque of recognition for her cupcake entry at the Galadari Hotel in Colombo.'],
]

const photos = [
  ['plaque', 'Cupcake category plaque presentation, Sri Lanka Cake Awards 2020'],
  ['ceremony', 'Certificate presentation at the Finest Bakes Institute ceremony, 2020'],
  ['cupcake', 'Certificate of participation in the Cupcake Award, 2020'],
  ['medals', 'Sri Lanka Cake Award and Exhibition 2020 and Sri Lanka Talent Awards 2023 medals'],
  ['rising-stars', 'Rising Stars – Women Entrepreneurs certificate for Flour Shower'],
  ['nvq', 'National Certificate in Cake Decorating, NVQ Level 4, 2024'],
  ['diploma', 'Diploma in Confectionary Art with Merit, Nest Academy and Dec-O-Cake, 2021'],
  ['sugarcraft', 'City & Guilds Level 3 Certificate in Sugarcraft, 2020'],
  ['chocolate', 'Chocolate Techniques and Sugar Art certificate from The Culinary Academy by Chef DK'],
]

const awards=[
  ...milestones.map(([year,name,detail],i)=>({year,name,detail,photo:[5,4,6,7,0][i]})),
  {year:'',name:'Chocolate techniques and sugar art',detail:'At The Culinary Academy by Chef DK, Shahma also trained in chocolate techniques, pulled sugar and blown sugar.',photo:8},
  {year:'',name:'Homepreneur Awards',detail:'The Homepreneur Awards recognised Shahma as an NRI winner.'},
  ...[1,2,3].map((photo,i)=>({photo,year:'',name:['Certificate presentation','Cupcake participation certificate','Cake and talent awards medals'][i],detail:'',galleryOnly:true}))
].map(({photo,...item})=>({...item,type:'achievement',price:'',featured:false,status:'Published',
  image:photo===undefined?'':'/achievements/'+photos[photo][0]+'.jpg',caption:photos[photo]?.[1]||''}))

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
].map(([type,name,image,detail=''])=>({type,name,image:'/menu/'+image+'.jpg',detail,price:'',status:type==='cake'?'Published':'Enquiry',featured:false})).concat(awards)

export const whatsapp = message => 'https://wa.me/94767707765?text='+encodeURIComponent(message)
