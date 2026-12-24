import { z } from 'zod'

export const VisitNote = z.object({
  whatWasSaid: z.string().trim().min(1),
  papersOffered: z.array(z.string()),
  staffRole: z.string().nullable(),
})
export type VisitNote = z.infer<typeof VisitNote>
