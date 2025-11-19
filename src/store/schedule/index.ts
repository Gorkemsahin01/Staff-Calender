/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Action } from "redux-actions";
import { handleActions } from "redux-actions";

import types from "./types";

import type { ErrorBE } from "../../utils/types";
import type { ScheduleInstance } from "../../models/schedule";

import dayjs from "dayjs";

export interface ScheduleState {
  errors: ErrorBE;
  loading: boolean;
  schedule: ScheduleInstance;
}

const initialState: ScheduleState = {
  loading: false,
  errors: {},
  schedule: {} as ScheduleInstance,
};

const scheduleReducer: any = {
  
  [types.FETCH_SCHEDULE_SUCCESS]: (
    state: ScheduleState,
    { payload }: Action<ScheduleInstance>
  ): ScheduleState => ({
    ...state,
    loading: false,
    errors: {},
    schedule: payload,
  }),

  [types.FETCH_SCHEDULE_FAILED]: (
    state: ScheduleState,
    { payload }: Action<ErrorBE>
  ): ScheduleState => ({
    ...state,
    loading: false,
    errors: payload,
  }),

[types.UPDATE_ASSIGNMENT_DATE]: (
  state: ScheduleState,
  { payload }: { payload: { assignmentId: string; newDate: string } }
): ScheduleState => {
  const { assignmentId, newDate } = payload;

  if (!state.schedule?.assignments) return state;

  const assignments = [...state.schedule.assignments];
  const index = assignments.findIndex((a) => a.id === assignmentId);

  if (index === -1) return state;

  const oldAssignment = assignments[index];

  const durationMinutes = dayjs(oldAssignment.shiftEnd).diff(
    dayjs(oldAssignment.shiftStart),
    "minute"
  );

  const newStart = dayjs(newDate);
  const newEnd = newStart.add(durationMinutes, "minute");

  assignments[index] = {
    ...oldAssignment,
    shiftStart: newStart.toISOString(),
    shiftEnd: newEnd.toISOString(),
    isUpdated: true,
  };

  return {
    ...state,
    schedule: {
      ...state.schedule,
      assignments,
    },
  };
},
};

export default handleActions(scheduleReducer, initialState) as any;
