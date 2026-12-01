import { Injectable } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import 'multer';

@Injectable()
export class AwsService {
    private s3 = new S3Client({
        region: 'us-east-2',
        credentials: {
            accessKeyId: process.env.accesskey_bucket!,
            secretAccessKey: process.env.secretkey_bucket!,
        },
    });

    async uploadFile(file: Express.Multer.File) {
        const key = `${Date.now()}-${file.originalname}`;
        const bucket = 'nest-ocso-test-isaac';
        const url = `https://${bucket}.s3.us-east-2.amazonaws.com/${key}`;
        const command = new PutObjectCommand({
            Key: key,
            Body: file.buffer,
            Bucket: bucket,
            ContentType: file.mimetype,
        });
        await this.s3.send(command);
        return url;
    }
}