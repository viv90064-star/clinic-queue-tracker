const ClinicLanguage = {
  get: key => document.querySelector('[data-msg="' + key + '"]')?.textContent || key,
  render() {}
};
