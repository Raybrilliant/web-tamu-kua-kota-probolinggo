import { getProvinces, getRegencies, getDistricts, getVillages } from 'idn-area-data';

let cachedProvinces: { code: string; name: string }[] | null = null;
let cachedRegencies: { code: string; province_code: string; name: string }[] | null = null;
let cachedDistricts: { code: string; regency_code: string; name: string }[] | null = null;
let cachedVillages: { code: string; district_code: string; name: string }[] | null = null;

export async function getAllProvinces() {
  if (!cachedProvinces) {
    cachedProvinces = await getProvinces();
  }
  return cachedProvinces;
}

export async function getRegenciesByProvince(provinceCode: string) {
  if (!cachedRegencies) {
    cachedRegencies = await getRegencies();
  }
  return cachedRegencies.filter((r) => r.province_code === provinceCode);
}

export async function getDistrictsByRegency(regencyCode: string) {
  if (!cachedDistricts) {
    cachedDistricts = await getDistricts();
  }
  return cachedDistricts.filter((d) => d.regency_code === regencyCode);
}

export async function getVillagesByDistrict(districtCode: string) {
  if (!cachedVillages) {
    cachedVillages = await getVillages();
  }
  return cachedVillages.filter((v) => v.district_code === districtCode);
}
