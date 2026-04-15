-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: switchback.proxy.rlwy.net    Database: smart_accident_reporting
-- ------------------------------------------------------
-- Server version	9.4.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `accident_reports`
--

DROP TABLE IF EXISTS `accident_reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `accident_reports` (
  `report_id` int NOT NULL AUTO_INCREMENT,
  `citizen_id` int NOT NULL,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `accident_type` varchar(50) NOT NULL,
  `description` text,
  `date_time` datetime NOT NULL,
  `status` enum('reported','police_assigned','ambulance_assigned','responding','resolved') DEFAULT 'reported',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`report_id`),
  KEY `citizen_id` (`citizen_id`),
  KEY `idx_accident_reports_status` (`status`),
  KEY `idx_accident_reports_location` (`latitude`,`longitude`),
  CONSTRAINT `accident_reports_ibfk_1` FOREIGN KEY (`citizen_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `accident_reports`
--

LOCK TABLES `accident_reports` WRITE;
/*!40000 ALTER TABLE `accident_reports` DISABLE KEYS */;
INSERT INTO `accident_reports` VALUES (1,1,40.71280000,-74.00600000,'Car Accident','Two cars collided at intersection','2023-10-01 14:30:00','reported','2026-03-16 10:57:01'),(2,2,34.05220000,-118.24370000,'Pedestrian Accident','Person hit by vehicle','2023-10-02 09:15:00','police_assigned','2026-03-16 10:57:01'),(3,13,12.88013060,79.12254420,'Minor',NULL,'2026-03-17 12:05:25','police_assigned','2026-03-17 06:35:28'),(4,13,12.87774160,79.12120450,'Fatal',NULL,'2026-03-17 21:42:40','police_assigned','2026-03-17 16:12:42'),(5,13,12.88011860,79.12238800,'Minor',NULL,'2026-03-18 12:19:39','police_assigned','2026-03-18 06:49:40'),(6,13,12.88013120,79.12240340,'Major',NULL,'2026-03-18 12:37:07','reported','2026-03-18 07:07:08'),(7,13,12.88015230,79.12243720,'Minor',NULL,'2026-03-23 09:47:53','reported','2026-03-23 04:17:54'),(8,13,12.88015070,79.12243350,'Major',NULL,'2026-03-23 09:57:39','reported','2026-03-23 04:27:40'),(9,13,12.88018060,79.12250840,'Fatal',NULL,'2026-03-23 09:58:23','reported','2026-03-23 04:28:25'),(10,13,12.88012770,79.12239550,'Minor',NULL,'2026-03-27 11:41:39','police_assigned','2026-03-27 06:11:40');
/*!40000 ALTER TABLE `accident_reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `response_status`
--

DROP TABLE IF EXISTS `response_status`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `response_status` (
  `response_id` int NOT NULL AUTO_INCREMENT,
  `report_id` int NOT NULL,
  `responder_id` int NOT NULL,
  `responder_role` enum('police','ambulance') NOT NULL,
  `current_status` enum('assigned','en_route','on_scene','transporting','completed') NOT NULL,
  `updated_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `notes` text,
  PRIMARY KEY (`response_id`),
  KEY `responder_id` (`responder_id`),
  KEY `idx_response_status_report` (`report_id`),
  CONSTRAINT `response_status_ibfk_1` FOREIGN KEY (`report_id`) REFERENCES `accident_reports` (`report_id`) ON DELETE CASCADE,
  CONSTRAINT `response_status_ibfk_2` FOREIGN KEY (`responder_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `response_status`
--

LOCK TABLES `response_status` WRITE;
/*!40000 ALTER TABLE `response_status` DISABLE KEYS */;
INSERT INTO `response_status` VALUES (1,1,3,'police','en_route','2026-03-16 10:57:01','Heading to scene'),(2,1,5,'ambulance','assigned','2026-03-16 10:57:01','Preparing ambulance'),(3,2,4,'police','on_scene','2026-03-16 10:57:01','Assessing situation'),(4,2,6,'ambulance','transporting','2026-03-16 10:57:01','Victim en route to hospital'),(5,3,7,'police','en_route','2026-03-17 07:53:34',NULL),(6,3,8,'ambulance','on_scene','2026-03-17 07:55:33',NULL),(7,4,7,'police','assigned','2026-03-17 16:12:42',NULL),(8,4,8,'ambulance','assigned','2026-03-17 16:12:42',NULL),(9,5,7,'police','assigned','2026-03-18 06:49:40',NULL),(10,5,8,'ambulance','assigned','2026-03-18 06:49:40',NULL),(11,10,20,'police','en_route','2026-03-27 06:12:06',NULL);
/*!40000 ALTER TABLE `response_status` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('citizen','police','ambulance') NOT NULL,
  `location_lat` decimal(10,8) DEFAULT NULL,
  `location_lng` decimal(11,8) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'John Citizen','john@example.com','1234567890','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','citizen',40.71280000,-74.00600000,'2026-03-16 10:57:01','2026-03-16 10:57:01'),(2,'Jane Citizen','jane@example.com','1234567891','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','citizen',34.05220000,-118.24370000,'2026-03-16 10:57:01','2026-03-16 10:57:01'),(3,'Officer Smith','smith@police.com','1234567892','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','police',40.75890000,-73.98510000,'2026-03-16 10:57:01','2026-03-16 10:57:01'),(4,'Officer Johnson','johnson@police.com','1234567893','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','police',34.05220000,-118.24370000,'2026-03-16 10:57:01','2026-03-16 10:57:01'),(5,'Medic Brown','brown@ambulance.com','1234567894','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','ambulance',40.75890000,-73.98510000,'2026-03-16 10:57:01','2026-03-16 10:57:01'),(6,'Medic Davis','davis@ambulance.com','1234567895','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','ambulance',34.05220000,-118.24370000,'2026-03-16 10:57:01','2026-03-16 10:57:01'),(7,'Test Police','test.police@smart.local','5550001001','$2b$10$b1WVSk6JPwz.NUiJHWF0cu33P92U/zwcrguLknTJqttM.Ykk96vsm','police',12.93428000,79.13562000,'2026-03-16 11:04:38','2026-03-27 06:13:17'),(8,'Test Ambulance','test.ambulance@smart.local','5550001002','$2b$10$OWcxSSPYZi465I8OtGsq9OvruKOpSyeb8KLMEyf9epZN89O7qid0m','ambulance',12.93428000,79.13562000,'2026-03-16 11:04:38','2026-03-23 04:30:46'),(13,'karthi','karthi@gmail.com','8870152747','$2b$10$uC7gy1K8qlOlMu2u2SdcbuAm0JYPJ1AKpAeK0Bn3djlmkg3dk7Zf.','citizen',NULL,NULL,'2026-03-17 05:03:08','2026-03-17 05:03:08'),(20,'Vishwa','vishwa@123gmail.com','9791367367','$2b$10$pv5YRNge1RNoJQf4hR/e6uTPvMj9HUpfcJdZyoe4b.CXGc4uwZwMu','police',12.87998990,79.12245400,'2026-03-27 06:09:22','2026-03-27 06:11:03');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-03-27 12:16:38
