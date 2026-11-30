import type { APIRoute } from 'astro';
import {
  getAllProvinces,
  getRegenciesByProvince,
  getDistrictsByRegency,
  getVillagesByDistrict
} from '@/lib/area';

export const GET: APIRoute = async ({ url }) => {
  const type = url.searchParams.get('type') || 'provinces';

  try {
    let data: any[] = [];

    if (type === 'provinces') {
      data = await getAllProvinces();
    } else if (type === 'regencies') {
      const provinceCode = url.searchParams.get('provinceCode') || '';
      if (provinceCode) {
        data = await getRegenciesByProvince(provinceCode);
      }
    } else if (type === 'districts') {
      const regencyCode = url.searchParams.get('regencyCode') || '';
      if (regencyCode) {
        data = await getDistrictsByRegency(regencyCode);
      }
    } else if (type === 'villages') {
      const districtCode = url.searchParams.get('districtCode') || '';
      if (districtCode) {
        data = await getVillagesByDistrict(districtCode);
      }
    }

    return new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=86400'
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, message: 'Gagal memuat data wilayah' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
