/**
 * Message contracts for extension communication
 */

export type AcceptedSubmissionMessage = {
  type: "ACCEPTED_SUBMISSION";
  payload: {
    title: string;
    problemSlug: string;
    problemNumber: number;
    language: string;
    code: string;
    isPotd: boolean;
    isContest: boolean;
  };
};

export type ExtensionMessage = AcceptedSubmissionMessage;

export type MessageResponse = {
  success: boolean;
  error?: string;
  skipped?: boolean;
  reason?: string;
};
