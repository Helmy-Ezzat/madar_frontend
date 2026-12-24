import { Building2 } from 'lucide-react';
import OfficePublicPhoto from './OfficePublicPhoto';
import { officeAvatarUrl, officeInitial } from '@/lib/office-avatar';
import type { OfficeAvatarIdentity } from '@/types';

export default function OfficeAvatar({ name, identity, src, className = '', fill = false }: {
    name?: string;
    identity?: OfficeAvatarIdentity;
    src?: string;
    className?: string;
    fill?: boolean;
}) {
    const photo = src ?? officeAvatarUrl(identity);
    const fallback = officeInitial(name) || <Building2 className="size-1/2" strokeWidth={1.5} />;
    return <span aria-hidden="true" data-office-avatar={identity?.kind ?? ''}
        className={`grid shrink-0 select-none place-items-center overflow-hidden ${fill ? 'size-full' : 'aspect-square rounded-full bg-primary-tint font-bold text-primary'} ${className}`}>
        {photo ? <OfficePublicPhoto key={photo} src={photo} fallback={fallback} lazy={!fill} /> : fallback}
    </span>;
}
