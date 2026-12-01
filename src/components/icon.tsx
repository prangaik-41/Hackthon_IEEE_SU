import {
  Award, BadgeCheck, BookOpen, Bot, BrainCircuit, Building2, CalendarDays, CircuitBoard, ClipboardList, Cpu, Factory,
  FlaskConical, Gauge, Globe2, HeartPulse, Leaf, Lightbulb, ListChecks, Microscope, Plane, Presentation, Rocket, Scale,
  ShieldCheck, Sprout, Trophy, Upload, UserPlus, Users, Wifi, Wrench, Zap, Circle, Car, Satellite, Battery, Code2,
  GraduationCap, Droplets, Recycle, Landmark, Sun,
  type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  Award, BadgeCheck, BookOpen, Bot, BrainCircuit, Building2, CalendarDays, CircuitBoard, ClipboardList, Cpu, Factory,
  FlaskConical, Gauge, Globe2, HeartPulse, Leaf, Lightbulb, ListChecks, Microscope, Plane, Presentation, Rocket, Scale,
  ShieldCheck, Sprout, Trophy, Upload, UserPlus, Users, Wifi, Wrench, Zap, Circle, Car, Satellite, Battery, Code2,
  GraduationCap, Droplets, Recycle, Landmark, Sun,
};

export function DynamicIcon({ name, className }: { name: string | null | undefined; className?: string }) {
  const Icon = (name && ICONS[name]) || Cpu;
  return <Icon className={className} aria-hidden />;
}
