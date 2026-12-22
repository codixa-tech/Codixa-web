import urgent from './icons/urgent.webp';
import medium from './icons/medium.webp';
import low from './icons/low.webp';

const SRC = { urgent, medium, low };

/** The 3D object that stands for a priority: a beacon, gears or a message. Always shown next to its name. */
export default function PriorityIcon({ priority, className = '' }) {
  return <img className={`picon ${className}`} src={SRC[priority]} width="384" height="384" alt="" draggable="false" />;
}
