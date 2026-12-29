import { processFilings } from './process';

/** Turns the text of an uploaded file into a company, with plain error messages. */
export function readFilings(text: string) {
  if (!text.trim()) throw new Error('The file is empty');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('The file is not valid JSON');
  }
  return processFilings(data);
}
