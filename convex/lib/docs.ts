import { v } from "convex/values";
import {
  activityFields,
  cardFields,
  columnFields,
  conversationFields,
  metricFields,
  projectFields,
  signupFields,
  socialViewFields,
  watchFields,
  whiteboardFields,
} from "../schema";

export const signupDoc = v.object({ _id: v.id("signups"), _creationTime: v.number(), ...signupFields });
export const socialViewDoc = v.object({
  _id: v.id("socialViews"),
  _creationTime: v.number(),
  ...socialViewFields,
});
export const whiteboardDoc = v.object({
  _id: v.id("whiteboards"),
  _creationTime: v.number(),
  ...whiteboardFields,
});

export const columnDoc = v.object({ _id: v.id("columns"), _creationTime: v.number(), ...columnFields });
export const cardDoc = v.object({ _id: v.id("cards"), _creationTime: v.number(), ...cardFields });
export const metricDoc = v.object({ _id: v.id("metrics"), _creationTime: v.number(), ...metricFields });
export const conversationDoc = v.object({
  _id: v.id("conversations"),
  _creationTime: v.number(),
  ...conversationFields,
});
export const projectDoc = v.object({ _id: v.id("projects"), _creationTime: v.number(), ...projectFields });
export const watchDoc = v.object({ _id: v.id("watch"), _creationTime: v.number(), ...watchFields });
export const activityDoc = v.object({ _id: v.id("activity"), _creationTime: v.number(), ...activityFields });
