// Tambahkan 'Get' di dalam kurung kurawal ini
import { Controller, Post, Body, Get, Delete, Param } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Kiosk } from './kiosk.entity';

@Controller('kiosks')
export class KioskController {
  constructor(
    @InjectRepository(Kiosk)
    private kioskRepo: Repository<Kiosk>,
  ) {}

  @Get() // Sekarang @Get() sudah dikenali
  async findAll() {
    return await this.kioskRepo.find();
  }

  // TAMBAHKAN INI: Fungsi Hapus
  @Delete(':id')
  async remove(@Param('id') id: number) {
    return await this.kioskRepo.delete(id);
  }

  @Post()
async createKiosk(@Body() data: any) {
  // Debug: Pastikan di terminal NestJS muncul datanya
  console.log('Data masuk:', data);

  if (!data.geometry) {
    throw new BadRequestException('Geometry data is missing!');
  }

  const newKiosk = this.kioskRepo.create({
    name: data.name,
    area: data.area,
    geometry: data.geometry, // TypeORM + PostGIS akan mengubah ini jadi ST_GeomFromGeoJSON otomatis
  });

  return await this.kioskRepo.save(newKiosk);
  }
}