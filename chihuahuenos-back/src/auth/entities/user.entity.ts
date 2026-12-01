import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class User {
    @PrimaryGeneratedColumn("uuid")
    userId: string;

    @Column("text")
    userFullName: string;

    @Column("text", { unique: true })
    userEmail: string;

    @Column("text")
    userPassword: string;

    @Column("simple-array", {
        default: "Client",
    })
    userRoles: string[];

    @Column("text", { nullable: true })
    idDocumentUrl: string | null;

    @Column("text", { default: "SIN VERIFICAR" })
    verificationStatus: string; // UNVERIFIED | PENDING | VERIFIED | REJECTED
}