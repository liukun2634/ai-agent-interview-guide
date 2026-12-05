import type { APIRoute } from 'astro';
import { getAllSearchRecords } from '@lib/search-data';

export const prerender = true;

export const GET: APIRoute = async () => {
  const records = await getAllSearchRecords();
  return new Response(JSON.stringify(records, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
