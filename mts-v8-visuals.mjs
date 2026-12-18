const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export const serviceThemes={
 'software-development':['engineering','Product architecture','Build','Integrate','Maintain'],
 'it-consulting':['consult','Technology decision','Assess','Compare','Prioritise'],
 'digital-platforms':['experience','Customer journey','Discover','Complete','Recover'],
 'business-systems-crm':['systems','Business records','Capture','Connect','Reconcile'],
 'ai-automation':['automation','Controlled automation','Intake','Validate','Review'],
 'web-development':['web','Responsive experience','Content','Design','Performance'],
 'cloud-infrastructure':['cloud','Operational readiness','Build','Release','Recover'],
 'cybersecurity':['security','Risk and access','Identify','Protect','Verify'],
 'web-presence-content':['content','Information architecture','Structure','Publish','Review']
};
export const industryThemes=['finance','health','commerce','logistics','property','saas'];
export function serviceFocus(slug){const [theme,title,...points]=serviceThemes[slug];return '<div class="focus-motif focus-'+theme+'" aria-label="'+esc(title)+'"><div class="focus-title">'+esc(title)+'</div><div class="focus-points">'+points.map((p,i)=>'<div class="focus-point"><span class="point-symbol" aria-hidden="true"></span><span>'+esc(p)+'</span></div>').join('')+'</div></div>'}
export function bannerVisual(slug,points){
 const t=serviceThemes[slug][0];
 if(t==='automation')return '<div class="banner-visual banner-automation"><div class="orbit-label orbit-top">'+esc(points[0])+'</div><div class="orbit-circle"><span class="orbit-mark" aria-hidden="true"><i></i><i></i><i></i></span><strong>AI + rules</strong></div><div class="orbit-label orbit-right">'+esc(points[1])+'</div><div class="orbit-label orbit-bottom">'+esc(points[2])+'</div><span class="orbit-track" aria-hidden="true"></span></div>';
 if(t==='experience')return '<div class="banner-visual banner-experience"><div class="device-wide"><span class="device-top"></span><div class="device-layout"><span></span><div><b>Design for people.</b><i></i><i></i><i></i></div></div></div><div class="device-small"><span></span><b>Every screen.</b><i></i><i></i></div><p>'+esc(points[0])+' · '+esc(points[1])+' · '+esc(points[2])+'</p></div>';
 return '<div class="banner-visual banner-cloud"><div class="cloud-flow">'+points.map((p,i)=>'<div class="cloud-unit"><div class="cloud-sign cloud-sign-'+i+'" aria-hidden="true"><i></i><i></i><i></i></div><span>'+esc(p)+'</span></div>').join('')+'</div><div class="cloud-baseline"><i></i><i></i><i></i></div><p>Deployment and recovery flow</p></div>';
}
export function caseArt(tone){const art={
 route:'<div class="art-route"><div class="route-road"></div><i class="route-pin pin-a"></i><i class="route-pin pin-b"></i><i class="route-pin pin-c"></i><span class="route-car"></span></div>',
 signal:'<div class="art-assistant"><div class="message message-a">Request received</div><div class="message message-b">Review details</div><div class="message message-c">Confirm appointment</div><span class="message-dot"><i></i><i></i><i></i></span></div>',
 surface:'<div class="art-website"><div class="web-window"><div class="web-window-top"><i></i><i></i><i></i></div><div class="web-window-body"><span class="web-graphic"></span><b>Explore. Enquire.</b><span class="web-line"></span><span class="web-cta"></span></div></div><div class="web-phone"><span></span><i></i><i></i></div></div>',
 hub:'<div class="art-crm"><span class="crm-entity crm-account">Account</span><span class="crm-entity crm-activity">Activity</span><span class="crm-main">Records</span><span class="crm-entity crm-tasks">Tasks</span><span class="crm-links"></span></div>',
 shield:'<div class="art-security"><div class="shield-body"><span></span><i></i></div><div class="security-keys"><i></i><i></i><i></i></div><div class="security-check">✓</div></div>',
 receipt:'<div class="art-retail"><div class="retail-scan"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="retail-ticket"><span>Sale</span><i></i><i></i><strong>✓</strong></div><div class="retail-stock"><span></span><span></span><span></span></div></div>'
 };return '<div class="case-art art-'+tone+'" aria-hidden="true">'+art[tone]+'</div>'}
