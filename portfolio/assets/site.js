'use strict';

const postsKey = 'td.portfolio.posts.v1';
const draftKey = 'td.portfolio.draft.v1';
const samplePosts = [
  {id:'pipeline-boundaries', date:'2026-12-09', title:'Where to draw the line in an AI pipeline', topic:'AI engineering', body:'A video summarizer looks like one feature from the interface. In the backend it is several jobs: extract the audio, transcribe the speech, and turn the transcript into a structured summary. Each stage has its own inputs and ways to fail.\n\nA useful design exercise is to ask what happens if the final step times out. If the transcript is retained under an appropriate retention policy, the application can retry the summary without reprocessing the video. If it cannot be retained, the design should account for the extra work and report that trade-off clearly.\n\nI’d test this with a short fixture and force one stage at a time to fail. That makes it possible to verify which steps are retried and what the user sees while the job recovers.', sample:true},
  {id:'document-schemas', date:'2026-12-07', title:'Giving OCR output a shape', topic:'Document processing', body:'Two receipts can carry the same information in completely different layouts. A schema gives a downstream application a consistent way to read the result.\n\nOne design question is how to represent a field that could not be read. Leaving it empty can be more useful than returning a plausible guess.', sample:true},
  {id:'trip-invites', date:'2026-11-23', title:'Designing a trip invite that travels well', topic:'Full-stack', body:'A trip invite often arrives in a group chat. The person opening it may need to check the itinerary before they commit to joining.\n\nThat makes the invite a good place to explain the trip and the next action in a few lines.', sample:true},
  {id:'sql-context', date:'2026-11-09', title:'What a database agent needs to know', topic:'Data & AI', body:'A plain-language question may refer to a business concept with several possible meanings in a database. Inspecting the schema gives the agent a way to ground its query in the tables and columns that actually exist.\n\nShowing the query alongside a short explanation can make the result easier to check.', sample:true}
];

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function posts() {
  return [...read(postsKey, []), ...samplePosts];
}

function postLink(post) {
  return '/blog/post/?id=' + encodeURIComponent(post.id);
}

function formatDate(date) {
  if (date.length === 4) return date;
  return new Intl.DateTimeFormat('en-IN', {
    day:'numeric', month:'short', year:'numeric', timeZone:'Asia/Kolkata'
  }).format(new Date(date));
}

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function entry(item) {
  const row = node('li');
  row.append(node('div', (item.displayDate ?? formatDate(item.date)) + ' · ' + item.topic, 'label'));
  const title = node('h3', item.url ? '' : item.title);
  if (item.url) {
    const link = node('a', item.title);
    link.href = item.url;
    title.append(link);
  }
  row.append(title, node('p', item.summary));
  return row;
}

const params = new URLSearchParams(location.search);
const viewsKey = 'td.portfolio.views.v1';
const dateOrder = (a,b) => Date.parse(b.date)-Date.parse(a.date);

for (const list of document.querySelectorAll('[data-posts]')) {
  const items = posts();
  const trending = params.get('sort') === 'trending' && !list.dataset.limit;
  const views = read(viewsKey, {});
  if (trending) {
    document.querySelector('[data-blog-heading]').textContent = 'Trending in this browser';
    items.sort((a,b) => (views[b.id] ?? 0) - (views[a.id] ?? 0) || dateOrder(a,b));
  } else {
    items.sort(dateOrder);
  }
  for (const post of items.slice(0, Number(list.dataset.limit || items.length))) {
    list.append(entry({...post, url:postLink(post), topic:post.sample ? post.topic + ' · Sample post' : post.topic,
      summary:post.body.length > 145 ? post.body.slice(0,145).trimEnd()+'…' : post.body}));
  }
}

const activity = document.querySelector('[data-activity]');
if (activity) {
  const events = [
    {date:'2026-08',displayDate:'Feb–Aug 2026',topic:'Experience',title:'Software Engineering Intern · Trinetra Security System',summary:'Built an enterprise CRM and a video-processing pipeline, and contributed to live communication features.'},
    {date:'2026-05',displayDate:'May 2026',topic:'Publication',title:'The Role of Explainable AI in Security Systems',url:'https://doi.org/10.55041/IJSREM64095',summary:'A survey of transparent threat detection, published in IJSREM.'},
    {date:'2026',topic:'Education',title:'Master of Computer Applications',summary:'PES Modern College of Engineering · 7.48 CGPA'},
    {date:'2024',topic:'Education',title:'Bachelor of Business Administration (Computer Applications)',summary:'PES Modern College of ASC · 9.16 CGPA'}
  ];
  for (const post of posts()) {
    events.push({...post, topic:post.sample ? 'Blog · Sample post' : 'Blog', url:postLink(post), summary:post.topic});
  }
  events.sort(dateOrder).forEach(item => activity.append(entry(item)));
}

const reading = {
  'pipeline-boundaries':[['Document OCR case study','/projects/document-ocr/'],['Gemini structured output','https://ai.google.dev/gemini-api/docs/structured-output']],
  'document-schemas':[['Document OCR case study','/projects/document-ocr/']],
  'trip-invites':[['GoLocal case study','/projects/golocal/']],
  'sql-context':[['Database agent case study','/projects/database-agent/']]
};
const postPage = document.querySelector('#post');
if (postPage) {
  const post = posts().find(item => item.id === params.get('id'));
  if (post) {
    const views = read(viewsKey, {});
    views[post.id] = (views[post.id] ?? 0) + 1;
    save(viewsKey, views);
    document.title = post.title + ' · Tejashree Dumasia';
    postPage.querySelector('[data-title]').textContent = post.title;
    postPage.querySelector('[data-date]').textContent = formatDate(post.date) + ' · ' + post.topic + (post.sample ? ' · Sample post' : '');
    postPage.querySelector('[data-body]').textContent = post.body;
    if (reading[post.id]) {
      const section = node('section','','section');
      const list = node('ul','','notes-list');
      section.append(node('h2','Related reading'),list);
      for (const [title,url] of reading[post.id]) {
        const link = node('a',title);
        link.href = url;
        const item = node('li');
        item.append(link);
        list.append(item);
      }
      postPage.after(section);
    }
  } else {
    postPage.querySelector('[data-title]').textContent = 'Post unavailable';
    postPage.querySelector('[data-body]').textContent = 'Posts written in the editor are stored in the browser where they were published.';
  }
}

const editor = document.querySelector('#editor');
if (editor) {
  const status = editor.querySelector('.status');
  const draft = read(draftKey, {});
  for (const field of ['title','topic','body']) editor.elements[field].value = draft[field] ?? '';
  editor.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries([...new FormData(editor)].map(([key,value]) => [key,value.trim()]));
    if (event.submitter?.value === 'draft') {
      status.textContent = save(draftKey,data) ? 'Draft saved in this browser.' : 'Browser storage is unavailable.';
      return;
    }
    if (!data.title || !data.body) {
      status.textContent = 'Enter a title and post before publishing.';
      return;
    }
    const post = {...data, topic:data.topic || 'Writing', id:crypto.randomUUID(), date:new Date().toISOString()};
    if (save(postsKey,[post,...read(postsKey,[])])) {
      save(draftKey,{});
      location.href = postLink(post);
    } else {
      status.textContent = 'Could not publish. Your text is still in the editor.';
    }
  });
}

const contact = document.querySelector('#contact-form');
contact?.addEventListener('submit', event => {
  event.preventDefault();
  contact.querySelector('.status').textContent = 'Preview complete. In the live flow, this message would be registered in the contact database.';
  if (motion && window.gsap) {
    gsap.fromTo('.scene',{z:60,rotationY:18},{z:0,rotationY:-22,ease:'back.out(1.4)',duration:.65,overwrite:true});
  }
});

const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const button of document.querySelectorAll('[data-rail]')) {
  const rail = button.closest('section').querySelector('.work-rail');
  button.addEventListener('click', () => {
    rail.scrollBy({left:Number(button.dataset.rail)*(rail.firstElementChild.offsetWidth+16),behavior:motion?'smooth':'instant'});
  });
}

if (motion && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('.hero h1, .detail h1', {y:14,opacity:0,duration:.65,ease:'power2.out'});
  gsap.utils.toArray('.section .heading').forEach(heading => {
    gsap.from(heading,{y:15,opacity:0,duration:.48,scrollTrigger:{trigger:heading,start:'top 94%',once:true}});
  });
  const artwork = document.querySelector('.hero-art');
  if (artwork) {
    gsap.to(artwork.querySelector('.layers'),{y:18,ease:'none',scrollTrigger:{trigger:artwork,start:'top top',end:'bottom top',scrub:true}});
  }
  for (const item of document.querySelectorAll('.btn, .credential')) {
    item.addEventListener('pointerenter',event => {
      if (event.pointerType==='mouse') gsap.to(item,{y:-3,duration:.2,overwrite:true});
    });
    item.addEventListener('pointerleave',() => gsap.to(item,{y:0,duration:.2,overwrite:true}));
    if (item.matches('.btn')) {
      item.addEventListener('pointerdown',() => gsap.to(item,{scale:.97,duration:.12,overwrite:true}));
      const reset = () => gsap.to(item,{scale:1,duration:.18,overwrite:true});
      item.addEventListener('pointerup',reset);
      item.addEventListener('pointercancel',reset);
      item.addEventListener('pointerleave',reset);
    }
  }
  const art = document.querySelector('.contact-art');
  if (art) {
    const scene = art.querySelector('.scene');
    const tiltX = gsap.quickTo(scene,'rotationX',{duration:.42,ease:'power2.out'});
    const tiltY = gsap.quickTo(scene,'rotationY',{duration:.42,ease:'power2.out'});
    gsap.from(scene,{scale:.85,opacity:0,duration:.7,ease:'power2.out'});
    art.addEventListener('pointermove',event => {
      if (event.pointerType !== 'mouse') return;
      const bounds = art.getBoundingClientRect();
      tiltX(28-(event.clientY-bounds.top)/bounds.height*38);
      tiltY(-30+(event.clientX-bounds.left)/bounds.width*58);
    });
    art.addEventListener('pointerleave',() => {tiltX(18);tiltY(-22);});
  }
}

const engineering = document.querySelector('.engineering');
if (engineering) {
  const stack = {
    apps:['Build shared itineraries that update in real time using React, Socket.io, and PostgreSQL.','/projects/golocal/','See GoLocal ↗'],
    services:['Connect schema inspection, SQL query execution, and plain-language summaries with Node.js and LangChain.js.','/projects/database-agent/','See the database agent ↗'],
    ai:['Turn scanned documents into structured JSON with OpenCV, EasyOCR, and Gemini.','/projects/document-ocr/','See Document OCR ↗']
  };
  const controls = [...engineering.querySelectorAll('[data-stack]')];
  const result = engineering.querySelector('.stack-result');
  function select(button) {
    const [description,url,label] = stack[button.dataset.stack];
    controls.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
    result.querySelector('[data-stack-text]').textContent = description;
    const link = result.querySelector('[data-stack-link]');
    link.href = url;
    link.textContent = label;
    if (motion && window.gsap) gsap.fromTo(result,{opacity:.62,y:4},{opacity:1,y:0,duration:.24,overwrite:true});
  }
  for (const button of controls) {
    button.addEventListener('click', () => select(button));
    button.addEventListener('pointerenter', event => {
      if (motion && window.gsap && event.pointerType === 'mouse') gsap.to(button,{x:4,duration:.2,overwrite:true});
    });
    button.addEventListener('pointerleave', () => {
      if (motion && window.gsap) gsap.to(button,{x:0,duration:.2,overwrite:true});
    });
  }
  if (motion && window.gsap) {
    const grid = engineering.querySelector('.hero-grid');
    engineering.addEventListener('pointermove', event => {
      const bounds = engineering.getBoundingClientRect();
      grid.style.setProperty('--gx', (event.clientX-bounds.left)+'px');
      grid.style.setProperty('--gy', (event.clientY-bounds.top)+'px');
    });
    engineering.addEventListener('pointerdown', event => {
      const bounds = engineering.getBoundingClientRect();
      const pulse = node('span','','grid-pulse');
      pulse.setAttribute('aria-hidden','true');
      pulse.style.left = (event.clientX-bounds.left)+'px';
      pulse.style.top = (event.clientY-bounds.top)+'px';
      engineering.append(pulse);
      gsap.fromTo(pulse,{scale:.2,opacity:.9},{scale:3.2,opacity:0,duration:.65,ease:'power2.out',onComplete:()=>pulse.remove()});
    });
    if (window.ScrollTrigger) {
      gsap.to(grid,{y:16,ease:'none',scrollTrigger:{trigger:engineering,start:'top top',end:'bottom top',scrub:true}});
    }
  }
}

const analytics = document.querySelector('#analytics');
if (analytics) {
  fetch('/api/analytics', {cache:'no-store'}).then(response => {
    if (!response.ok) throw new Error('Analytics unavailable');
    return response.json();
  }).then(data => {
    analytics.querySelector('[data-total]').textContent = data.total.toLocaleString('en-IN');
    analytics.querySelector('[data-today]').textContent = data.days.at(-1).views.toLocaleString('en-IN');
    analytics.querySelector('[data-pages]').textContent = data.pages;
    for (const row of data.routes) {
      const link = node('a',row.path);
      link.href = row.path;
      const item = node('li');
      item.append(link,document.createTextNode(' · '+row.views));
      analytics.querySelector('[data-routes]').append(item);
    }
    for (const row of [...data.days].reverse()) {
      analytics.querySelector('[data-days]').append(node('li',formatDate(row.day)+' · '+row.views));
    }
    analytics.querySelector('[role=status]').textContent = data.total ? '' : 'No page views recorded yet.';
    analytics.querySelectorAll('[hidden]').forEach(element => element.hidden = false);
  }).catch(() => {
    analytics.querySelector('[role=status]').textContent = 'Page views are temporarily unavailable.';
  });
}
