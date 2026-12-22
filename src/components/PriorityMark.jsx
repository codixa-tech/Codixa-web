import './priority-mark.css';

const LEVEL = { urgent: 3, medium: 2, low: 1 };

/** Ticket priority as filled diamonds: three for urgent, two for medium, one for low. Always shown next to its name. */
export default function PriorityMark({ priority }) {
  return (
    <span className="pmark" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <i key={n} className={n <= LEVEL[priority] ? 'is-on' : ''} />
      ))}
    </span>
  );
}
