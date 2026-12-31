export type Values = Record<string, number | [number, number]>;
export type Painter = (values: Values) => void;

export { renderer } from '../../public/zill/graphics.js';
