// Sector-specific decision points and collection categories; no fabricated client outcomes.
export const caseEditorial={
 'hvac-plumbing-growth-audit':{group:'operations',focus:'Booking, resource assignment and service visibility',points:[
 ['Reliable schedule','Define booking windows, technician availability and conflict rules so appointment confirmation does not depend on a dispatcher checking separate calendars.'],
 ['Field updates','Provide a mobile-friendly job view with a clear status history and a way to flag exceptions when a technician cannot complete a task.'],
 ['Operational evidence','Use unassigned work, rescheduling frequency and completion history as measures to evaluate dispatch effectiveness after implementation.']]},
 'whatsapp-ai-sales-assistant':{group:'automation',focus:'Structured intake, human review and booking integration',points:[
 ['Grounded responses','Maintain an approved service knowledge base, separate answers from booking authority and route uncertain requests to people.'],
 ['Transactional safeguards','Validate available appointment slots before confirmation and preserve identifiers to prevent duplicate reservations.'],
 ['Quality assessment','Review representative conversations for missing details, incorrect interpretations and successful escalation before expanding automation.']]},
 'gohighlevel-funnels-crm':{group:'operations',focus:'Responsive experience, enquiry qualification and CRM handoff',points:[
 ['Clear buying journeys','Organise service information around actual business questions and guide relevant enquiries to a short, accessible contact flow.'],
 ['Dependable handoff','Map submission fields to the customer system, record delivery status and provide a recovery path when integration is unavailable.'],
 ['Practical evaluation','Review page performance, conversion steps, accessibility and enquiry completeness instead of relying on traffic alone.']]},
 'crm-business-management':{group:'automation',focus:'Customer record integrity, task ownership and system integration',points:[
 ['A trusted record','Map organisations, contacts, opportunities and activity to stable identifiers, with a review path for potential duplicate records.'],
 ['Visibility with access control','Provide staff with the information relevant to their responsibilities while limiting access to restricted records and actions.'],
 ['Migration confidence','Test representative imports, reconcile important fields and document exceptions before making the new system authoritative.']]},
 'urapra':{group:'infrastructure',focus:'Access review, identity controls and operational assurance',points:[
 ['Clear identity boundaries','Establish which accounts, roles and systems are in scope. Define approval responsibilities for access changes.'],
 ['Reviewable controls','Record relevant access and configuration changes and provide a repeatable process for reviewing exceptions.'],
 ['Recovery readiness','Test agreed recovery and legitimate-access scenarios alongside security requirements so controls remain operationally useful.']]},
 'pos-system':{group:'operations',focus:'Sales capture, stock synchronization and reconciliation',points:[
 ['Transaction accuracy','Use stable transaction references, location and SKU identifiers and explicit state changes for sales, returns and corrections.'],
 ['Connected inventory','Agree when stock changes are committed, how offline updates synchronize and which records remain authoritative.'],
 ['Exception-led reconciliation','Surface missing, delayed or duplicate events to relevant staff and test representative trading and refund scenarios.']]}
};
