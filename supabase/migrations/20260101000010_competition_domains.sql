-- Competition domains for IEEE INNOVATE 2026 (stored as competition categories; editable in Admin -> Domains).
insert into public.competition_categories (slug, title, description, icon, sort_order, is_active) values
  ('agriculture-agritech', 'Agriculture & AgriTech', 'Technology for productive, resilient and sustainable farming — precision agriculture, crop and soil monitoring, smart irrigation and farm automation.', 'Sprout', 1, true),
  ('healthcare-medtech', 'Healthcare & MedTech', 'Solutions for diagnosis, patient monitoring, assistive devices, telemedicine and accessible, affordable healthcare.', 'HeartPulse', 2, true),
  ('smart-cities-infrastructure', 'Smart Cities & Infrastructure', 'Smarter mobility, traffic, buildings, utilities and resilient urban infrastructure for growing cities.', 'Building2', 3, true),
  ('environment-sustainability', 'Environment & Sustainability', 'Pollution monitoring, climate action, conservation and solutions that make sustainable living practical.', 'Leaf', 4, true),
  ('education-edtech', 'Education & EdTech', 'Tools and platforms that make learning more accessible, engaging, personalised and inclusive.', 'GraduationCap', 5, true),
  ('energy-renewables', 'Energy & Renewable Resources', 'Renewable generation, energy storage, efficiency and smart-grid solutions for a clean energy future.', 'Zap', 6, true),
  ('robotics-automation', 'Robotics & Automation', 'Robots, drones, intelligent automation and control systems for industry, services and everyday life.', 'Bot', 7, true),
  ('water-resource-management', 'Water Resource Management', 'Water quality, conservation, distribution, rain-water harvesting and flood and drought management.', 'Droplets', 8, true),
  ('waste-management', 'Waste Management', 'Collection, segregation, recycling, e-waste handling and circular-economy solutions.', 'Recycle', 9, true),
  ('safety-security', 'Safety & Security', 'Personal safety, disaster response, cybersecurity and technologies that keep communities secure.', 'ShieldCheck', 10, true),
  ('governance-public-services', 'Governance & Public Services', 'Digital public services, transparency, civic engagement and better citizen-facing systems.', 'Landmark', 11, true),
  ('open-innovation', 'Open Innovation', 'Impactful engineering ideas that do not fit a single domain — bring any problem worth solving.', 'Lightbulb', 12, true)
on conflict (slug) do update set title = excluded.title, description = excluded.description, icon = excluded.icon,
  sort_order = excluded.sort_order, is_active = true;
