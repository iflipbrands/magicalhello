import type { ChildProfile } from "@/lib/types";

export const emptyChild: ChildProfile = {
  firstName: "",
  age: 0,
  interests: "",
  favoriteThings: "",
  christmasWishes: "",
  optionalMessage: "",
};

export function validateProfile(input: ChildProfile) {
  const errors: Partial<Record<keyof ChildProfile, string>> = {};
  const name = input.firstName.trim();

  if (!name) {
    errors.firstName = "Add your child's first name.";
  } else if (name.length > 32 || !/^[\p{L}][\p{L}\s.'’-]*$/u.test(name)) {
    errors.firstName = "Use a first name only, without numbers.";
  }

  return errors;
}

export function cleanProfile(input: ChildProfile): ChildProfile {
  return {
    firstName: input.firstName.trim(),
    age: 0,
    interests: "",
    favoriteThings: "",
    christmasWishes: "",
    optionalMessage: "",
  };
}
