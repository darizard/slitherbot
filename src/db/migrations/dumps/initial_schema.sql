-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: slitherbot
-- ------------------------------------------------------
-- Server version	8.0.46-0ubuntu0.24.04.6

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `AppInfo`
--

DROP TABLE IF EXISTS `AppInfo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `AppInfo` (
  `app_access_token` varchar(50) NOT NULL,
  `obtainment_timestamp` bigint NOT NULL,
  `expires_in` int NOT NULL,
  PRIMARY KEY (`app_access_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `EventAlerts`
--

DROP TABLE IF EXISTS `EventAlerts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `EventAlerts` (
  `sub_id` varchar(36) NOT NULL,
  `image_file` varchar(50) DEFAULT NULL,
  `audio_file` varchar(50) DEFAULT NULL,
  `alert_text` varchar(50) DEFAULT NULL,
  `duration` int DEFAULT NULL,
  `audio_volume` int DEFAULT NULL,
  `category` varchar(25) DEFAULT NULL,
  `image_file_name` varchar(50) DEFAULT NULL,
  `audio_file_name` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`sub_id`),
  CONSTRAINT `fk_alerts_eventsub` FOREIGN KEY (`sub_id`) REFERENCES `EventSubs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `EventSubs`
--

DROP TABLE IF EXISTS `EventSubs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `EventSubs` (
  `channel_id` varchar(36) NOT NULL,
  `type` varchar(100) NOT NULL,
  `version` varchar(2) NOT NULL,
  `id` varchar(36) NOT NULL,
  PRIMARY KEY (`channel_id`,`type`),
  UNIQUE KEY `id` (`id`),
  CONSTRAINT `fk_EventSubs_Users` FOREIGN KEY (`channel_id`) REFERENCES `Users` (`channel_id`) ON UPDATE CASCADE,
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `SlitherIDs`
--

DROP TABLE IF EXISTS `SlitherIDs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `SlitherIDs` (
  `slither_id` int NOT NULL AUTO_INCREMENT,
  `twitch_id` varchar(36) DEFAULT NULL,
  `refresh_token` varchar(50) DEFAULT NULL,
  `alerts_token` varchar(50) DEFAULT NULL,
  `require_login` tinyint(1) NOT NULL,
  PRIMARY KEY (`slither_id`),
  UNIQUE KEY `twitch_id` (`twitch_id`),
  UNIQUE KEY `alerts_token` (`alerts_token`),
  CONSTRAINT `fk_SlitherIDs_Users` FOREIGN KEY (`twitch_id`) REFERENCES `Users` (`channel_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `Users`
--

DROP TABLE IF EXISTS `Users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Users` (
  `channel_id` varchar(36) NOT NULL,
  `access_token` varchar(36) NOT NULL DEFAULT '',
  `refresh_token` varchar(50) NOT NULL DEFAULT '',
  `scopes` json NOT NULL DEFAULT (_utf8mb4'{}'),
  `expires_in` int NOT NULL DEFAULT '0',
  `obtainment_timestamp` bigint NOT NULL DEFAULT '0',
  PRIMARY KEY (`channel_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping routines for database 'slitherbot'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-26 22:58:35
