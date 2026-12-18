export type UserPreference = {
  id: string;
  baseCurrency: string;
  timezone: string;
  locale: string;
  theme: "LIGHT" | "DARK" | "SYSTEM";
  weekStartDay: number;
};

export type UserProfile = {
  id: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
  phoneNumber: string | null;
  isActive: boolean;
  onboardingCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  preference: UserPreference | null;
};

export type CurrentUserQueryData = {
  getCurrentUser: UserProfile;
};

export type UserLoadStatus = "idle" | "loading" | "succeeded" | "failed";

export type UserState = {
  profile: UserProfile | null;
  status: UserLoadStatus;
  error: string | null;
  requestId: string | null;
};

export type GraphQLResponse<TData> = {
  data?: TData | null;
  errors?: Array<{ message: string }>;
};
