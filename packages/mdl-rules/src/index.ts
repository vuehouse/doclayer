import { default as DL001 } from './rules/DL001';
import { default as DL002 } from './rules/DL002';

import type { Rule } from 'markdownlint';

export { default as config } from './config';
export default [DL001, DL002] as Rule[];
