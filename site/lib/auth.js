import { cookies } from 'next/headers'; import { redirect } from 'next/navigation'; import { valid } from './password';
export const signedIn = async () => valid((await cookies()).get('studio')?.value);
export async function requireStudio() { if (!(await signedIn())) redirect('/studio/login'); }
