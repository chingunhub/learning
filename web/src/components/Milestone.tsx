import { CourseLink } from './CourseLink';
import { useEffect, useRef } from 'react';
import type { Milestone as MilestoneInfo } from '../../../shared/stages';
import { Mascot } from './Mascot';
import { Icon } from './Icon';
import { runUrl } from '../learningRun';

export function Milestone({ milestone, onClose }: { milestone: MilestoneInfo; onClose: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="milestone"
      ref={modal}
      aria-labelledby="milestone-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === modal.current) onClose();
      }}
    >
      <div>
        <button className="icon-btn" onClick={onClose} aria-label="Back to the editor">
          <Icon name="close" />
        </button>
        <Mascot face={milestone.face} size={112} mood="bliss" />
        <h2 id="milestone-title">{milestone.title}</h2>
        <p>{milestone.body}</p>
        <div className="milestone-actions">
          <CourseLink className="btn primary" href={milestone.link.href}>
            {milestone.link.label} <Icon name="right" />
          </CourseLink>
          <a className="btn" download href={runUrl('/api/builds/' + milestone.id + '?download=1')}>
            Download project
          </a>
        </div>
      </div>
    </dialog>
  );
}
