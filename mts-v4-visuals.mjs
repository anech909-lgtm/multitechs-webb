const art={
 'software-development':['Interwoven architecture','Interwoven blue and white continuous engineered bands, representing connected software components.'],
 'it-consulting':['Decision lens','Three intersecting precision rings surrounding a ceramic core, representing technology assessment.'],
 'digital-platforms':['Responsive surfaces','Four curved, organically shaped surfaces lead from a central point, representing connected digital experiences.'],
 'business-systems-crm':['Connected records','Three interlocking alloy and ceramic loops representing integrated business information.'],
 'ai-automation':['Inference constellation','Curved orbital computation paths with signal nodes around a ceramic nucleus.'],
 'web-development':['Digital fabric','Overlapping sculptural surfaces with flowing content paths.'],
 'cloud-infrastructure':['Distributed layers','Stacked floating rings connected by a continuous central orchestration path.'],
 'cybersecurity':['Controlled boundary','Alternating shell segments surround a protected core with verification nodes.'],
 'web-presence-content':['Discovery waves','Expanding precision rings and a central beacon, representing discoverability.'],
 'financial-services':['Reconciliation','Three contoured ledger surfaces carry validated records along precise paths.'],
 'healthcare':['Controlled information','Two interwoven data channels with structured links and context boundaries.'],
 'retail-ecommerce':['Stock movement','Layered transaction rings and moving stock events.'],
 'logistics':['Directed pathways','Curved parallel transport channels connect the points of exchange.'],
 'real-estate':['Connected spaces','Curved architectural tiers represent properties, sites and connected operations.'],
 'technology':['Tenant boundaries','Three distinct capsule-shaped tenant modules connect to shared application services.'],
 'hvac-plumbing-growth-audit':['Coordinated routes','Crossing curved service routes with scheduling points.'],
 'appointment-assistant':['Appointment flow','Multiple tilted circular paths converge towards a single confirmed event.'],
 'gohighlevel-funnels-crm':['Web experience','Sculpted flowing digital surfaces and structured content paths.'],
 'crm-business-management':['Operational connections','Sculpted integration branches connect independent services with a shared record core.'],
 'urapra':['Identity boundary','Three offset identity membranes surround an elongated verification core.'],
 'pos-system':['Retail transactions','Curved transaction gateways track items and connect inventory paths.'],
 'approach':['Reviewable delivery','Four flowing parallel channels connect successive review milestones.'],
 'partner':['A shared commitment','Two continuous interlocking loops and a shared central commitment.'],
 'contact':['Connected conversation','Two curved precision rings converge around a shared communication point.']
};
const alt=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function visual(key,priority=false,interactive=priority){
 if(key==='whatsapp-ai-sales-assistant')key='appointment-assistant';
 if(!art[key])key='approach';
 const [title,desc]=art[key];
 return '<figure class="sculpture sculpture-'+key+'" data-sculpture="'+key+'"><div class="sculpture-stage"><div class="sculpture-halo" aria-hidden="true"></div><div class="sculpture-track" aria-hidden="true"><i></i></div><div class="sculpture-object"><img src="/sculptures/'+key+'.webp" width="1000" height="760" alt="'+alt(desc)+'" '+(priority?'fetchpriority="high"':'loading="lazy"')+' decoding="async"></div></div><figcaption>'+alt(title)+'</figcaption>'+(interactive?'<div class="viewer-action"><button class="view-3d" type="button" aria-expanded="false">Explore in 3D</button><span class="viewer-status" role="status"></span></div>':'')+'</figure>';
}
export const allArt=Object.keys(art);
