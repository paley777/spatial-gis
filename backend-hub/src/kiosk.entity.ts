import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class Kiosk {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ type: 'float', nullable: true })
area: number; // Tambahkan ini agar database bisa menampung data luas

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Geometry', // Bisa Point atau Polygon
    srid: 4326, // Standar koordinat bumi (WGS84)
  })
  geometry: string; 
}