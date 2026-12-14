-- Hayyna seed data: public venues and official events ONLY, each with its source.
-- Never seed clubs: every club must come from a real organiser, so every club counts as proof.
-- The content team adds partner cafés, pitches and more December events (with sources) before launch.
-- Re-check every row before going live; update verified_at when you do.
-- Removed for now: 'Madinat Zayed Community Centre' may be the same place as the Abu Dhabi Community Centre
-- in Madinat Zayed. Add it back only once someone confirms they are two different buildings.

insert into public.venues (town, name_en, name_ar, kind, source_url, verified_at) values
  ('madinat_zayed', 'Abu Dhabi Community Centre, Madinat Zayed', 'مركز أبوظبي المجتمعي، مدينة زايد', 'centre',
   'https://www.mediaoffice.abudhabi/en/community/emirates-nuclear-energy-company-enec-and-authority-of-social-contribution-maan-partner-to-support-activities-of-abu-dhabi-community-center-in-al-dhafra-region', null),
  ('madinat_zayed', 'Madinat Zayed Cycling Track', 'مسار مدينة زايد للدراجات الهوائية', 'track',
   'https://www.mediaoffice.abudhabi/en/topic/al-dhafra-municipality', null),
  ('madinat_zayed', 'Dalma Mall, Madinat Zayed', 'دلما مول، مدينة زايد', 'mall',
   'https://www.dubizzle.com/blog/property/al-dhafra-abu-dhabi-overview/', null),
  ('al_dhannah', 'Ruwais Central Park', 'حديقة الرويس المركزية', 'park',
   'https://www.addcd.gov.ae/Media-Center/News/Abu-Dhabi-Moments-rolls-into-Al-Dhannah-for-another-weekend-of-fun-from-25---27-November', null),
  ('al_dhannah', 'Al Dhannah Community Harbour', 'ميناء الظنة المجتمعي', 'harbour',
   'https://www.adportsgroup.com/en/news-and-media/2026/04/30/hamdan-bin-zayed-inaugurates-abu-dhabis-first-solar-integrated-community-harbour-in-al-dhannah', null),
  ('al_dhannah', 'Al Dhannah Mall', 'الظنة مول', 'mall',
   'https://www.propertyfinder.ae/en/area-insights/abu-dhabi/al-ruwais', null),
  ('ghayathi', 'Ghayathi Sports and Community Centre', 'مركز غياثي الرياضي والمجتمعي', 'centre',
   'https://www.mediaoffice.abudhabi/en/sport/hamdan-bin-zayed-inaugurates-ghayathi-community-sport-center-in-al-dhafra-region/', null);

insert into public.events (town, title, title_ar, category, starts_at, ends_at, place_text, source, link, status) values
  ('liwa', 'Liwa International Festival', 'مهرجان ليوا الدولي', 'culture',
   '2026-12-11 16:00+04', '2027-01-02 23:59+04', 'Tal Moreeb, Liwa', 'official',
   'https://visitabudhabi.ae/en/campaign/liwa-international-festival-2026', 'live');
