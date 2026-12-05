export const INDEPENDENT_DIRECTIONS = ["increases", "decreases", "stays about the same"] as const;

export const DEPENDENT_DIRECTIONS = ["increase", "decrease", "stay about the same"] as const;

export const VARIABLE_ROLES = ["INDEPENDENT", "DEPENDENT"] as const;

export const HYPOTHESIS_STATUSES = ["DRAFT", "ACCEPTED", "REJECTED"] as const;

export const QUESTION_STATUSES = ["OPEN", "ARCHIVED"] as const;

export const JOB_HYPOTHESIS_DRAFT = "HYPOTHESIS_DRAFT";

export type VariableInput = {
  role: string;
  name: string;
  direction: string;
};

export function directionsFor(role: string) {
  return role === "DEPENDENT" ? DEPENDENT_DIRECTIONS : INDEPENDENT_DIRECTIONS;
}

export function isVariableRole(value: string) {
  return (VARIABLE_ROLES as readonly string[]).includes(value);
}

export function isDirection(role: string, value: string) {
  return (directionsFor(role) as readonly string[]).includes(value);
}

export function isHypothesisStatus(value: string) {
  return (HYPOTHESIS_STATUSES as readonly string[]).includes(value);
}

function sameValue(values: string[]) {
  return values.every((value) => value === values[0]);
}

/**
 * Deterministic notebook sentence. No model call.
 * One independent and one dependent produce:
 * If [independent] [direction], [dependent] will [direction], because [mechanism].
 */
export function assembleHypothesis(
  mechanism: string,
  variables: VariableInput[],
): { text: string } | { error: string } {
  const independents = variables.filter((item) => item.role === "INDEPENDENT" && item.name.trim());
  const dependents = variables.filter((item) => item.role === "DEPENDENT" && item.name.trim());
  if (independents.length === 0) return { error: "Add an independent variable with a name." };
  if (dependents.length === 0) return { error: "Add a dependent variable with a name." };
  if (independents.some((item) => !isDirection("INDEPENDENT", item.direction))) {
    return { error: "Each independent variable needs a direction such as increases." };
  }
  if (dependents.some((item) => !isDirection("DEPENDENT", item.direction))) {
    return { error: "Each dependent variable needs a direction such as decrease." };
  }
  const because = mechanism.trim().replace(/[.\s]+$/g, "");
  if (because.length < 8) return { error: "Write a mechanism of at least 8 characters." };

  const independentClause = sameValue(independents.map((item) => item.direction))
    ? `${independents.map((item) => item.name.trim()).join(" and ")} ${independents[0].direction}`
    : independents.map((item) => `${item.name.trim()} ${item.direction}`).join(" and ");

  const dependentDirections = dependents.map((item) => item.direction);
  if (sameValue(dependentDirections)) {
    const dependentName = dependents.map((item) => item.name.trim()).join(" and ");
    return {
      text: `If ${independentClause}, ${dependentName} will ${dependentDirections[0]}, because ${because}.`,
    };
  }

  const dependentClause = dependents
    .map((item) => `${item.name.trim()} will ${item.direction}`)
    .join(" and ");
  return { text: `If ${independentClause}, ${dependentClause}, because ${because}.` };
}
