import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const schema = readFileSync(resolve(__dirname, '../../db/schema.sql'), 'utf8');

describe('booking SQL cutoff', () => {
  it.each(['book_tickets', 'hold_tickets', 'confirm_ticket_hold'])('%s checks the actual clock after locking the event', (name) => {
    const definition = schema.split(`create or replace function public.${name}(`)[1]?.split('$$;')[0];

    expect(definition).toMatch(/from public\.events\s+where id = [^;]+\s+for update;[\s\S]*?if v_event\.date <= clock_timestamp\(\) then/i);
    expect(definition).toMatch(/update public\.events\s+set available_seats = [^;]+?\s+and date > clock_timestamp\(\)/i);
  });
});
