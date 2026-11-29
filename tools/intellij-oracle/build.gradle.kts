import org.jetbrains.intellij.platform.gradle.TestFrameworkType

plugins {
    java
    id("org.jetbrains.intellij.platform") version "2.20.1"
}

repositories {
    mavenCentral()
    intellijPlatform {
        defaultRepositories()
    }
}

dependencies {
    intellijPlatform {
        local(providers.gradleProperty("ide").getOrElse("C:/Users/jedre/AppData/Local/Programs/IntelliJ IDEA Ultimate 2025.3"))
        bundledPlugin("com.intellij.java")
        testFramework(TestFrameworkType.Platform)
        testFramework(TestFrameworkType.Plugin.Java)
    }
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.opentest4j:opentest4j:1.3.0")
}

intellijPlatform {
    buildSearchableOptions = false
    instrumentCode = false
    pluginConfiguration {
        ideaVersion { sinceBuild = "253" }
    }
}

tasks.test {
    useJUnit()
    maxHeapSize = "4g"
    systemProperty("oracle.cases", providers.gradleProperty("cases").getOrElse(""))
    systemProperty("oracle.out", providers.gradleProperty("out").getOrElse(""))
    systemProperty("oracle.jdk", providers.gradleProperty("jdk").getOrElse(""))
    testLogging {
        events("failed")
        showStandardStreams = true
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
    outputs.upToDateWhen { false }
}
