import { Icon } from '../../../design-system/Icon';
import { cx } from '../../../shared/lib/cx';
import type { Pace } from '../model/pace';
import { TRACK_LABEL } from '../model/shares';
import { dayName } from './dayName';

/** Says plainly whether the plan ends on time, and what to change when it does not. */
export function PaceNote({ pace }: { pace: Pace }) {
  return (
    <p className={cx('flex items-start gap-2 text-sm', pace.onTime ? 'text-ink-3' : 'text-danger')}>
      <Icon name={pace.onTime ? 'check' : 'clock'} size={15} className="mt-0.5 shrink-0" />
      {pace.onTime
        ? `On time: everything is covered at least once by ${dayName(pace.finish)}.`
        : `At this pace you finish around ${dayName(pace.finish)}, after your end date of ${dayName(pace.end)}. ${pace.slowest ? `${TRACK_LABEL[pace.slowest]} needs the most time. ` : ''}Add study time, add days, or drop a subject.`}
    </p>
  );
}
