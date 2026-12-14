export const formatDate = (date: Date, locale: string = 'uk-UA'): string => {
  return date.toLocaleDateString(locale);
};

