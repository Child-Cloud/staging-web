import { User } from '@shared/schema';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    user?: User;
    pendingTwoFA?: {
      userId: string;
      tempToken: string;
    };
  }
}

declare global {
  namespace Express {
    interface Request {
      session: SessionData & {
        id: string;
        regenerate: (callback: (err: any) => void) => void;
        destroy: (callback: (err: any) => void) => void;
        reload: (callback: (err: any) => void) => void;
        save: (callback: (err: any) => void) => void;
        touch: () => void;
      };
    }
  }
}