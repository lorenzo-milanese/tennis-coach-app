import { STROKES } from '@/lib/constants';
import { Capsules } from './ui';

export function StrokeChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <Capsules options={['Tutti', ...STROKES]} value={value} onChange={onChange} />;
}
