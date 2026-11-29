import "@testing-library/jest-dom/vitest";
import { MotionGlobalConfig } from "framer-motion";

// Make animations resolve instantly so component tests do not depend on timers.
MotionGlobalConfig.skipAnimations = true;
