-- Two outcomes for a visit that didn't end in a finished repair. Before these,
-- such a job had to be recorded as Completed or Cancelled, and neither is true.
--
-- NoShow:      the technician went, but the customer wasn't there, so no work
--              was done. Frees the time for other bookings, like Cancelled.
-- ReturnVisit: the technician was there, but the job isn't finished and needs
--              another visit, e.g. it's waiting on a part. Keeps its time, like
--              Completed, because the technician was working.
--
-- A customer who turns down the repair, or an appliance not worth fixing, is
-- Completed: the visit is over and nobody is going back.

-- AlterEnum
ALTER TYPE "BookingStatus" ADD VALUE 'NoShow';
ALTER TYPE "BookingStatus" ADD VALUE 'ReturnVisit';
