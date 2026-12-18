import { createSlice } from "@reduxjs/toolkit";
import { fetchCurrentUser, resetCurrentUser } from "../actions/user.actions";
import type { UserState } from "../types/user.types";

const initialState: UserState = {
  profile: null,
  status: "idle",
  error: null,
  requestId: null,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(resetCurrentUser, () => initialState)
      .addCase(fetchCurrentUser.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.profile = action.payload;
        state.status = "succeeded";
        state.error = null;
        state.requestId = null;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.profile = null;
        state.status = "failed";
        state.error = action.payload ?? action.error.message ?? "Could not load your profile.";
        state.requestId = null;
      });
  },
});

export default userSlice.reducer;
