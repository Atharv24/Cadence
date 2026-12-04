import {
  Ban,
  Bed,
  BookOpen,
  CheckCircle2,
  ChefHat,
  Clock,
  Droplets,
  Dumbbell,
  Footprints,
  GlassWater,
  Heart,
  MonitorOff,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';

export const ICON_OPTIONS: { key: string; label: string }[] = [
  { key: 'clock', label: 'Clock' },
  { key: 'ban', label: 'Avoid' },
  { key: 'chef-hat', label: 'Cook' },
  { key: 'droplets', label: 'Shower' },
  { key: 'bed', label: 'Bed' },
  { key: 'glass-water', label: 'Water' },
  { key: 'footprints', label: 'Move' },
  { key: 'moon', label: 'Sleep' },
  { key: 'smartphone-off', label: 'No Screens' },
  { key: 'book-open', label: 'Read' },
  { key: 'dumbbell', label: 'Workout' },
  { key: 'sparkles', label: 'Clean' },
  { key: 'heart', label: 'Health' },
  { key: 'sun', label: 'Morning' },
  { key: 'check-circle', label: 'Goal' },
];

interface GoalIconProps {
  name: string;
  className?: string;
}

export function GoalIcon({ name, className = 'h-4 w-4' }: GoalIconProps) {
  switch (name) {
    case 'clock':
      return <Clock className={className} />;
    case 'ban':
      return <Ban className={className} />;
    case 'chef-hat':
      return <ChefHat className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'bed':
      return <Bed className={className} />;
    case 'glass-water':
      return <GlassWater className={className} />;
    case 'footprints':
      return <Footprints className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'smartphone-off':
      return <MonitorOff className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'check-circle':
    default:
      return <CheckCircle2 className={className} />;
  }
}
