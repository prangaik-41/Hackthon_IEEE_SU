/**
 * Leadership & Vision — Sanjivani University (names, roles and portraits as published by
 * Sanjivani University on skh.sanjivaniuniversity.com). Portraits live in /public/leadership.
 */
export type Leader = { name: string; badge: string; title: string; photo: string };
export type LeadershipGroup = { id: string; heading: string; description: string; leaders: Leader[] };

export const LEADERSHIP: LeadershipGroup[] = [
  {
    id: "patrons",
    heading: "Leadership & Vision",
    description: "Guided by visionaries who believe in innovation and excellence.",
    leaders: [
      { name: "Hon'ble Shri. Nitinrao Shankarrao Kolhe", badge: "Patron", title: "Chairman, SRES", photo: "/leadership/nitinrao-shankarrao-kolhe.jpg" },
      { name: "Hon'ble Shri. Amit Nitinrao Kolhe", badge: "Patron", title: "President, Sanjivani University", photo: "/leadership/amit-nitinrao-kolhe.jpg" },
    ],
  },
  {
    id: "guiding",
    heading: "Guiding Leadership",
    description: "Steering the vision with dedication and expertise.",
    leaders: [
      { name: "Dr. AjayKumar G. Thakur", badge: "Co-Patron", title: "Vice-Chancellor, Sanjivani University", photo: "/leadership/ajaykumar-g-thakur.jpg" },
      { name: "Prof. Amol A. Dhakane", badge: "Co-Patron", title: "Registrar, Sanjivani University", photo: "/leadership/amol-a-dhakane.jpg" },
    ],
  },
  {
    id: "academic",
    heading: "Academic Leadership",
    description: "The academic minds shaping innovation and excellence.",
    leaders: [
      { name: "Dr. Kavitha Rani Paramasivan", badge: "Dean", title: "Dean, School of Engineering and Technology", photo: "/leadership/kavitha-rani-paramasivan.jpg" },
      { name: "Dr. R. Priya", badge: "Dean", title: "Dean, School of Commerce and Management", photo: "/leadership/r-priya.jpg" },
      { name: "Dr. Makarand Kulkarni", badge: "Dean", title: "Dean, School of Sciences", photo: "/leadership/makarand-kulkarni.jpg" },
      { name: "Dr. Sarita Pawar", badge: "Dean", title: "Dean, School of Pharmaceutical Sciences", photo: "/leadership/sarita-pawar.jpg" },
      { name: "Dr. Vinod R. Malkar", badge: "Dean", title: "Dean – Online Education & Distance Learning", photo: "/leadership/vinod-r-malkar.jpg" },
    ],
  },
];
