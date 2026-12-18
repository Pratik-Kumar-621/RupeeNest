import { createAction, createAsyncThunk } from "@reduxjs/toolkit";
import { runGraphQLQuery } from "../queries/graphql-client";
import { GET_CURRENT_USER } from "../queries/user.queries";
import type { CurrentUserQueryData, UserProfile } from "../types/user.types";

export const resetCurrentUser = createAction("user/resetCurrentUser");

export const fetchCurrentUser = createAsyncThunk<
  UserProfile,
  void,
  { rejectValue: string }
>("user/fetchCurrentUser", async (_, { rejectWithValue }) => {
  try {
    const data = await runGraphQLQuery<CurrentUserQueryData>(GET_CURRENT_USER);
    return data.getCurrentUser;
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : "Could not load your profile.",
    );
  }
});
