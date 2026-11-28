import { publicProcedure, router } from "../index";
import { authRouter } from "./auth";
import { coursesRouter } from "./courses";
import { enrollmentRouter } from "./enrollment";
import { levelsRouter } from "./levels";
import { paymentsRouter } from "./payment";
import { razorpayRouter } from "./razorpay";
import { reportsRouter } from "./reports";
import { studentsRouter } from "./students";
import { usersRouter } from "./users";

export const appRouter = router({
  auth: authRouter,
  students: studentsRouter,
  enrollments: enrollmentRouter,
  payments: paymentsRouter,
  razorpay: razorpayRouter,
  reports: reportsRouter,
  users: usersRouter,
  courses: coursesRouter,
  levels: levelsRouter,
  healthCheck: publicProcedure.query(() => "OK"),
});

export type AppRouter = typeof appRouter;
