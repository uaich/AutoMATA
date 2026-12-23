export type AnswerType = "expression" | "vector" | "equation";

export interface Problem {
  id: string;
  title: string;
  topic: string;
  promptLatex: string;
  expectedLatex: string;
  answerType: AnswerType;
  hint: string;
  solutionStepsLatex: string[];
}

export interface GradeRequest {
  student_latex: string;
  expected_latex: string;
  answer_type: AnswerType;
}

export interface GradeResponse {
  correct: boolean;
  parsed_student_latex: string;
  error: string | null;
}
