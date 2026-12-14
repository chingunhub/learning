import type { ComponentProps } from 'react';
import { courseHref, onLinkClick } from '../router';

/** Keep a real link for the browser's Open in new tab and Copy link actions. */
export function CourseLink({ href, onClick = onLinkClick, ...rest }: ComponentProps<'a'> & { href: string }) {
  return <a {...rest} href={courseHref(href)} onClick={onClick} />;
}
